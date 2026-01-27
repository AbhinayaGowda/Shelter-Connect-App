"use client";

import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "../ui/switch";

export default function ShelterFilters() {
    const { userFilters, setUserFilters } = useAppContext();

    const handleValueChange = (key: string, value: any) => {
        setUserFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleAccessibilityChange = (need: string) => {
        setUserFilters(prev => {
            const newNeeds = prev.accessibility.includes(need)
                ? prev.accessibility.filter(n => n !== need)
                : [...prev.accessibility, need];
            return { ...prev, accessibility: newNeeds };
        });
    };

    return (
        <Card>
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
                <div className="space-y-2">
                    <Label htmlFor="gender">For Whom?</Label>
                    <Select value={userFilters.gender} onValueChange={value => handleValueChange('gender', value)}>
                        <SelectTrigger id="gender">
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="any">Anyone</SelectItem>
                            <SelectItem value="male">Men</SelectItem>
                            <SelectItem value="female">Women</SelectItem>
                            <SelectItem value="family">Families</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="age">Age Group</Label>
                     <Select value={userFilters.ageGroup} onValueChange={value => handleValueChange('ageGroup', value)}>
                        <SelectTrigger id="age">
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="any">Any Age</SelectItem>
                            <SelectItem value="child">Child (0-12)</SelectItem>
                            <SelectItem value="youth">Youth (13-18)</SelectItem>
                            <SelectItem value="adult">Adult (19-59)</SelectItem>
                            <SelectItem value="senior">Senior (60+)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex items-center space-x-2">
                    <Switch id="pets" checked={userFilters.pets} onCheckedChange={checked => handleValueChange('pets', checked)} />
                    <Label htmlFor="pets">Pets Allowed</Label>
                </div>
                <div className="space-y-2">
                    <Label>Accessibility</Label>
                    <div className="flex gap-4">
                        <div className="flex items-center space-x-2">
                            <Checkbox id="wheelchair" checked={userFilters.accessibility.includes('wheelchair')} onCheckedChange={() => handleAccessibilityChange('wheelchair')} />
                            <Label htmlFor="wheelchair">Wheelchair</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox id="visual" checked={userFilters.accessibility.includes('visual')} onCheckedChange={() => handleAccessibilityChange('visual')} />
                            <Label htmlFor="visual">Visual Aid</Label>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
